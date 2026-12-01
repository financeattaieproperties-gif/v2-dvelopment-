$ErrorActionPreference = 'Stop'
$folder = $PSScriptRoot
$bookPath = Join-Path $folder 'Attaie_Apartment_PreSale_Contract.xlsx'
$pdfPath = Join-Path $folder 'print-verification.pdf'
$map = Get-Content (Join-Path $folder 'workbook-map.json') -Raw | ConvertFrom-Json
$excel = $null
$book = $null
function Assert-Equal($actual, $expected, $label) {
    if ($actual -ne $expected) { throw "$label expected $expected; received $actual" }
}
try {
    $excel = New-Object -ComObject Excel.Application
    $excel.Visible = $false
    $excel.DisplayAlerts = $false
    $excel.EnableEvents = $false
    $book = $excel.Workbooks.Open($bookPath, 0, $false)
    $contract = $book.Worksheets.Item('Contract')
    $data = $book.Worksheets.Item('Contract Data')
    $pay = $book.Worksheets.Item('Installments')
    $excel.CalculateFullRebuild()
    Assert-Equal $book.Worksheets.Count 3 'Sheet count'
    Assert-Equal $pay.Range('C7').Value2 94250 'Contract price'
    Assert-Equal $pay.Range('F7').Value2 18850 'Down payment'
    Assert-Equal $pay.Range('I7').Value2 75400 'Balance'
    if ([Math]::Abs($pay.Range('E27').Value2 - 6283.37) -gt 0.001) { throw 'Final installment rounding' }
    if ([Math]::Abs($pay.Range('E34').Value2) -gt 0.001) { throw 'Schedule does not reconcile' }

    # Exercise cross-sheet behavior in actual Microsoft Excel, then restore all inputs.
    $data.Range($map.fields.area).Value2 = [double]150
    $excel.CalculateFull()
    Assert-Equal $contract.Range('J48').Value2 97500 'Live area change'
    $data.Range($map.fields.area).Value2 = [double]145
    $data.Range($map.fields.count).Value2 = [double]1
    $excel.CalculateFull()
    Assert-Equal $pay.Range('E16').Value2 75400 'One installment'
    Assert-Equal $contract.Range('B83').Text '' 'Inactive contract installment'
    $data.Range($map.fields.count).Value2 = [double]7
    $excel.CalculateFull()
    if ([Math]::Abs($pay.Range('E29').Value2 - 94250) -gt 0.001) { throw 'Seven installments do not reconcile' }
    $data.Range($map.fields.count).Value2 = [double]12
    $data.Range($map.fields.project).Value2 = 'Changed Project Test'
    $excel.CalculateFull()
    Assert-Equal $contract.Range('F6').Value2 'Changed Project Test' 'Project name link'
    $data.Range($map.fields.project).Value2 = 'Skyline Residences (Mock)'
    $data.Range($map.fields.downpct).Value2 = [double]0
    $excel.CalculateFull()
    Assert-Equal $pay.Range('F7').Value2 0 'Zero deposit'
    $data.Range($map.fields.downpct).Value2 = [double]1
    $excel.CalculateFull()
    Assert-Equal $pay.Range('I7').Value2 0 'Full deposit'
    $data.Range($map.fields.downpct).Value2 = [double]0.2
    $pay.Range('F16').Value2 = [double]100
    $excel.CalculateFull()
    Assert-Equal $pay.Range('J16').Value2 'Part paid' 'Partial receipt'
    $pay.Range('F16').Value2 = [double]0
    $data.Range($map.fields.area).ClearContents()
    $excel.CalculateFull()
    Assert-Equal $pay.Range('C7').Value2 'Check price inputs' 'Missing area'
    $data.Range($map.fields.area).Value2 = [double]145
    $excel.CalculateFullRebuild()

    # Fixed A4 size and a single manual break: Contract alone prints two pages.
    $contract.ResetAllPageBreaks()
    $contract.PageSetup.PrintArea = '$A$1:$N$120'
    $contract.PageSetup.PaperSize = 9
    $contract.PageSetup.Orientation = 1
    $contract.PageSetup.Zoom = 100
    $contract.PageSetup.LeftMargin = $excel.InchesToPoints(0.35)
    $contract.PageSetup.RightMargin = $excel.InchesToPoints(0.35)
    $contract.PageSetup.TopMargin = $excel.InchesToPoints(0.35)
    $contract.PageSetup.BottomMargin = $excel.InchesToPoints(0.35)
    $contract.PageSetup.HeaderMargin = 0
    $contract.PageSetup.FooterMargin = 0
    $contract.PageSetup.CenterHorizontally = $true
    $contract.PageSetup.PrintGridlines = $false
    $contract.PageSetup.PrintHeadings = $false
    $contract.HPageBreaks.Add($contract.Range('A61')) | Out-Null

    foreach ($sheet in @($contract, $data, $pay)) {
        $sheet.Activate()
        $excel.ActiveWindow.DisplayGridlines = $false
        $excel.ActiveWindow.Zoom = if ($sheet.Name -eq 'Contract') { 100 } else { 90 }
        $sheet.Range('A1').Select()
        # Excel will persist cached formula values and automatic calculation.
        try { $bad = $sheet.UsedRange.SpecialCells(-4123,16) } catch { $bad = $null }
        if ($null -ne $bad) { throw "Excel formula error at $($sheet.Name)!$($bad.Address())" }
    }
    $data.Activate()
    $data.Range('B2').Select()
    $data.Cells.Locked = $true
    foreach ($cell in $map.inputs) { $data.Range($cell).Locked = $false }
    $pay.Cells.Locked = $true
    $pay.Range('F15:F27').Locked = $false
    $pay.Range('H15:I27').Locked = $false
    # No password: users can unprotect from Review to change branding or layout.
    $data.Protect('', $false, $true, $true)
    $pay.Protect('', $false, $true, $true)
    $contract.Protect('', $false, $true, $true)
    $contract.Activate()
    $contract.Range('A1').Select()
    $excel.Calculation = -4105
    $book.ForceFullCalculation = $true
    $book.Save()
    $contract.ExportAsFixedFormat(0, $pdfPath)
    $report = [ordered]@{
        engine = 'Microsoft Excel native COM'
        sheetCount = $book.Worksheets.Count
        total = $pay.Range('C7').Value2
        deposit = $pay.Range('F7').Value2
        installmentBalance = $pay.Range('I7').Value2
        finalInstallment = $pay.Range('E27').Value2
        scheduleDifference = $pay.Range('E34').Value2
        images = $contract.Shapes.Count
        printArea = $contract.PageSetup.PrintArea
        horizontalPageBreaks = $contract.HPageBreaks.Count
        verticalPageBreaks = $contract.VPageBreaks.Count
        tests = 'Live area, project, installment count 1/7/12, 0%/100% deposit, partial receipt, blank required input; restored defaults; no Excel formula errors.'
        workbook = $bookPath
        pdf = $pdfPath
    }
    $report | ConvertTo-Json | Set-Content (Join-Path $folder 'native-excel-checks.json') -Encoding UTF8
    $report | ConvertTo-Json
    $book.Close($true)
    $book = $null
} finally {
    if ($null -ne $book) { $book.Close($false) }
    if ($null -ne $excel) { $excel.Quit(); [void][Runtime.InteropServices.Marshal]::FinalReleaseComObject($excel) }
    [GC]::Collect()
    [GC]::WaitForPendingFinalizers()
}
