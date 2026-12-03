<?php
declare(strict_types=1);
namespace Staff;

/** Delete unused internal inventory only; business history and stored files are retained. */
trait ProjectDeletion {
    private function authorizeProjectDeletion(): void {
        // Recheck the current actor even on an idempotent replay, and serialize demotion.
        $actor=$this->one('SELECT role,active,auth_version FROM core_users WHERE id=? FOR UPDATE',[$this->uid()]);
        if (!$actor || !(int)$actor['active'] || $actor['role']!=='ceo' || $this->user['role']!=='ceo') throw new HttpError(403,'Only the CEO can delete a project.');
        if (isset($this->user['auth_version']) && (int)$actor['auth_version']!==(int)$this->user['auth_version']) throw new HttpError(403,'Your access changed. Sign in again before deleting a project.');
        if (!$this->one("SELECT permission_code FROM core_role_permissions WHERE role_code='ceo' AND permission_code='inventory.manage' FOR UPDATE")) throw new HttpError(403,'Project management permission is required.');
    }

    private function deleteInventoryProject(int $id,array $body): array {
        $this->authorizeProjectDeletion();
        if (!$this->db->inTransaction()) throw new \LogicException('Project deletion requires the caller transaction.');
        if ($id<1) throw new HttpError(404,'Project not found.');
        if (!is_int($body['version']??null) || $body['version']<1) throw new \InvalidArgumentException('A positive project version is required.');
        $project=$this->record('inv_projects',$id,true);
        $this->version($project,$body);
        if (!is_string($body['confirmationCode']??null) || !hash_equals((string)$project['code'],$body['confirmationCode'])) throw new \InvalidArgumentException('Type the exact project code to confirm deletion.');
        if (!in_array($project['status'],['draft','presale'],true)) throw new HttpError(409,'Only an unused draft or pre-sale project can be deleted.');
        $units=$this->query('SELECT id,status FROM inv_apartments WHERE project_id=? ORDER BY id FOR UPDATE',[$id]);
        foreach ($units as $unit) if ($unit['status']!=='available') throw new HttpError(409,'This project has reserved or sold units and cannot be deleted.');

        // Legacy and polymorphic property references intentionally have no FK: inspect both.
        $unitIds='SELECT id FROM inv_apartments WHERE project_id=?';
        $linked="project_id=? OR apartment_id IN ($unitIds)";
        foreach (['cc_leads','crm_lead_referrals','crm_deal_handoffs','hr_contracts','eng_deliverables'] as $table) {
            if ($this->one("SELECT 1 FROM $table WHERE $linked LIMIT 1 FOR UPDATE",[$id,$id])) throw new HttpError(409,'This project has linked leads, contracts, payments or work history and cannot be deleted.');
        }
        $property="(property_kind='project' AND property_id=?) OR (property_kind='unit' AND property_id IN ($unitIds))";
        foreach (['cc_leads','crm_customer_property_leads'] as $table) {
            if ($this->one("SELECT 1 FROM $table WHERE $property LIMIT 1 FOR UPDATE",[$id,$id])) throw new HttpError(409,'This project has linked customer property records and cannot be deleted.');
        }
        foreach (['inv_project_sellers','inv_construction_companies'] as $table) {
            if ($this->one("SELECT 1 FROM $table WHERE project_id=? LIMIT 1 FOR UPDATE",[$id])) throw new HttpError(409,'This project has seller or construction-company records and cannot be deleted.');
        }
        if ($this->one("SELECT 1 FROM core_audit_events WHERE target_id=? AND action='hr.preparation_saved' LIMIT 1 FOR UPDATE",[$id])) throw new HttpError(409,'This project has preparation history and cannot be deleted.');

        // Fail closed for future FK extensions, including CASCADE children we must never erase.
        $database=(string)($this->one('SELECT DATABASE() AS database_name')['database_name']??'');
        $references=$this->query("SELECT TABLE_SCHEMA,TABLE_NAME,COLUMN_NAME,REFERENCED_TABLE_NAME,REFERENCED_COLUMN_NAME FROM information_schema.KEY_COLUMN_USAGE WHERE REFERENCED_TABLE_SCHEMA=DATABASE() AND REFERENCED_TABLE_NAME IN ('inv_projects','inv_apartments')");
        foreach ($references as $reference) {
            // Never follow a cross-database cascade or inspect another application's records.
            if ($reference['TABLE_SCHEMA']!==$database) throw new HttpError(409,'This project has cross-database dependencies requiring review and cannot be deleted.');
            if ($reference['REFERENCED_COLUMN_NAME']!=='id') throw new HttpError(409,'This project has alternate-key dependencies requiring review and cannot be deleted.');
            $table=$reference['TABLE_NAME'];$column=$reference['COLUMN_NAME'];$parent=$reference['REFERENCED_TABLE_NAME'];
            if ($parent==='inv_projects' && $column==='project_id' && in_array($table,['inv_apartments','inv_project_sales_agents'],true)) continue;
            if (!preg_match('/^[a-zA-Z0-9_]+$/D',$table) || !preg_match('/^[a-zA-Z0-9_]+$/D',$column)) throw new HttpError(409,'Project dependencies require review before deletion.');
            $predicate=$parent==='inv_projects'?"`$column`=?":"`$column` IN ($unitIds)";
            if ($this->one("SELECT 1 FROM `$table` WHERE $predicate LIMIT 1 FOR UPDATE",[$id])) throw new HttpError(409,'This project has linked business records and cannot be deleted.');
        }
        $assignments=$this->query('SELECT sales_agent_id FROM inv_project_sales_agents WHERE project_id=? ORDER BY sales_agent_id FOR UPDATE',[$id]);
        try {
            $this->execute('DELETE FROM inv_project_sales_agents WHERE project_id=?',[$id]);
            $this->execute('DELETE FROM inv_apartments WHERE project_id=?',[$id]);
            $this->execute('DELETE FROM inv_projects WHERE id=?',[$id]);
        } catch (\PDOException $error) {
            if (($error->errorInfo[1]??null)===1451) throw new HttpError(409,'This project has linked business records and cannot be deleted.');
            throw $error;
        }
        $this->audit('inventory.deleted',$id,json_encode(['code'=>$project['code'],'name'=>$project['name'],'version'=>(int)$project['version'],'status'=>$project['status'],'unitIds'=>array_map('intval',array_column($units,'id')),'assignedAgentIds'=>array_map('intval',array_column($assignments,'sales_agent_id'))],JSON_THROW_ON_ERROR));
        return ['id'=>$id,'deleted'=>true];
    }
}
