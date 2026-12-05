import { beforeEach, describe, expect, it, vi } from 'vitest';
import { validateProjectBatch } from '../../admin-panel/src/components/projectBatch';
import type { ProjectUnitInput } from '../../admin-panel/src/api';

const row = (unit_number: string): ProjectUnitInput => ({project_id:0,unit_number,title:null,floor:null,beds:null,baths:null,area:null,price:null,currency:'USD',status:'available',image_url:null,description:null});
beforeEach(() => vi.stubGlobal('localStorage', {getItem:()=>'en'}));
describe('project property batch validation', () => {
  it('accepts optional specs and legitimate zero/basement values', () => {
    expect(validateProjectBatch([row('A-1'), {...row('A-2'),floor:-1,beds:0,baths:0,price:0,area:85.25}])).toBeNull();
  });
  it('checks identifiers across pending rows and existing units', () => {
    expect(validateProjectBatch([row(' A-1 '), row('a-1')])).toContain('Duplicate unit number');
    expect(validateProjectBatch([row('a-1')], ['A-1'])).toContain('Duplicate unit number');
  });
  it('rejects values that cannot fit the deployed table or currency contract', () => {
    for (const patch of [{beds:128}, {baths:1.5}, {floor:-129}, {price:-1}, {area:Number.NaN}, {currency:'usd'}, {unit_number:' '}, {title:'a'.repeat(256)}]) {
      expect(validateProjectBatch([{...row('A-1'),...patch}])).not.toBeNull();
    }
  });
  it('caps batches at 500 without preventing a full valid batch', () => {
    const rows = Array.from({length:500},(_,index)=>row(`A-${index}`));
    expect(validateProjectBatch(rows)).toBeNull();
    expect(validateProjectBatch([...rows,row('A-501')])).toContain('500');
  });
  it('returns Dari validation guidance for Dari forms', () => {
    vi.stubGlobal('localStorage', {getItem:()=>'fa'});
    expect(validateProjectBatch([row('A-1'), row('A-1')])).toContain('شماره واحد تکراری');
  });
});
