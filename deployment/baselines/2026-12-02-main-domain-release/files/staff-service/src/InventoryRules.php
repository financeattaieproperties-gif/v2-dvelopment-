<?php
declare(strict_types=1);
namespace Staff;
use InvalidArgumentException;

final class InventoryRules {
    /** Return validated identity fields shared by inventory writes and their regression tests. */
    public static function unit(array $unit, int $floors, int $corridors, array $commercial, array $residential): array {
        $kind = $unit['kind'] ?? 'apartment';
        $floor = $unit['floor'] ?? null;
        $residentialUnit = in_array($kind,['apartment','duplex'],true);
        $classified = array_merge($commercial,$residential);
        if (!in_array($kind,['apartment','duplex','shop','supermarket'],true) || !is_int($floor) || !in_array($floor,$residentialUnit ? $classified : $commercial,true)) throw new InvalidArgumentException('Unit kind does not match selected floor.');
        $secondary = $kind === 'duplex' ? ($unit['secondaryFloor'] ?? null) : null;
        if ($kind === 'duplex' && (!is_int($secondary) || $secondary === $floor || !in_array($secondary,$classified,true))) throw new InvalidArgumentException('Duplex second floor must be a distinct project floor.');
        $corridor = (string)($unit['corridor'] ?? 'A');
        $number = strtoupper(Domain::text($unit['unitNumber'] ?? null,40));
        if ($residentialUnit) {
            if (!preg_match('/^[A-Z]$/D',$corridor) || ord($corridor)-65 >= $corridors) throw new InvalidArgumentException('Invalid corridor.');
            $suffix = substr($number,-2);
            if (!preg_match('/^[0-9]{2}$/D',$suffix) || (int)$suffix < 1) throw new InvalidArgumentException('Invalid apartment number.');
            $expected = $corridor.'-'.$floor.$suffix.($kind === 'duplex' ? '/'.$secondary.$suffix : '');
            if ($number !== $expected) throw new InvalidArgumentException('Invalid apartment number.');
        }
        $roof = CompletionRules::money($unit['roofAreaSqm'] ?? 0);
        $vip = !empty($unit['isVip']);
        $top = $secondary === null ? $floor : max($floor,$secondary);
        if ($roof < 0 || ($roof > 0 && !$vip) || ($vip && (!$residentialUnit || $top !== $floors))) throw new InvalidArgumentException('VIP roof area is separate and allowed only on the top residential floor.');
        return ['kind'=>$kind,'floor'=>$floor,'secondaryFloor'=>$secondary,'corridor'=>$corridor,'unitNumber'=>$number];
    }
}
