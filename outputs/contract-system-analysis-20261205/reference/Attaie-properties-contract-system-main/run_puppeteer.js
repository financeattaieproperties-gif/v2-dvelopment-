import puppeteer from 'puppeteer';

(async () => {
  const browser = await puppeteer.launch({ args: ['--no-sandbox', '--disable-setuid-sandbox'] });
  const page = await browser.newPage();
  
  page.on('console', msg => console.log('PAGE LOG:', msg.text()));
  
  await page.goto('http://localhost:3000', { waitUntil: 'networkidle0' });
  
  const content = await page.content();
  console.log(content.substring(0, 1000));
  
  // Extract error boundary text if any
  const errorText = await page.evaluate(() => document.body.innerText);
  console.log('--- PAGE TEXT ---');
  console.log(errorText.substring(0, 2000));
  
  await browser.close();
})();
