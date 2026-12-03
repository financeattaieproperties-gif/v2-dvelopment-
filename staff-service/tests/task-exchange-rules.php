<?php
declare(strict_types=1);
require __DIR__.'/../src/App.php';
require_once __DIR__.'/../src/InventoryRules.php';
use Staff\TaskExchangeRules as T;
use Staff\InventoryRules as I;
$n=0;
function check(bool $ok): void { global $n; $n++; if (!$ok) throw new RuntimeException('Assertion '.$n); }
function reject(callable $operation): void { try { $operation(); } catch (InvalidArgumentException|Staff\HttpError $e) { check(true); return; } check(false); }
$task=['id'=>9,'assignee_id'=>3,'assigned_by'=>2,'branch_id'=>1,'status'=>'in_progress'];
$actor=fn($id,$role='architect',$branch=1)=>['id'=>$id,'role'=>$role,'branch_id'=>$branch];
check(T::canRead($task,$actor(3)));
check(T::canRead($task,$actor(2,'sales_leader')));
check(T::canRead($task,$actor(1,'ceo',null)));
check(T::canRead($task,$actor(4,'manager')));
check(!T::canRead($task,$actor(4,'manager',2)));
check(!T::canRead($task,$actor(4)));
check(!T::canRead($task,$actor(3,'architect',2)));
check(T::direction($task,$actor(3),'submission')==='submission');
check(T::direction($task,$actor(2,'sales_leader'),'assignment')==='assignment');
check(T::direction($task,$actor(2,'sales_leader'),'review')==='review');
reject(fn()=>T::direction($task,$actor(3),'review'));
reject(fn()=>T::direction($task,$actor(5),'submission'));
check(T::progress(42)===42);
foreach([-1,101,2.4,'42',null] as $value) reject(fn()=>T::progress($value));
$duplex=['kind'=>'duplex','floor'=>1,'secondaryFloor'=>2,'unitNumber'=>'A-101/201','corridor'=>'A','roofAreaSqm'=>0];
check(I::unit($duplex,2,1,[1],[2])['secondaryFloor']===2);
check(I::unit(['kind'=>'apartment','floor'=>1,'unitNumber'=>'A-101'],2,1,[1],[2])['secondaryFloor']===null);
reject(fn()=>I::unit(array_replace($duplex,['secondaryFloor'=>1]),2,1,[1],[2]));
reject(fn()=>I::unit(array_replace($duplex,['unitNumber'=>'A-101/301']),2,1,[1],[2]));
reject(fn()=>I::unit(array_replace($duplex,['secondaryFloor'=>3]),2,1,[1],[2]));
reject(fn()=>I::unit(['kind'=>'shop','floor'=>2,'unitNumber'=>'SHOP'],2,1,[1],[2]));
reject(fn()=>I::unit(array_replace($duplex,['roofAreaSqm'=>3]),2,1,[1],[2]));
check(I::unit(array_replace($duplex,['isVip'=>true,'roofAreaSqm'=>3]),2,1,[1],[2])['secondaryFloor']===2);
echo "$n task exchange and inventory assertions passed\n";
