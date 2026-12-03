<?php
declare(strict_types=1);
namespace Staff;
use InvalidArgumentException;

/** Editor submissions share the durable publishing outbox without bypassing Website Admin review. */
trait DirectSubmission {
    private function authorizeDirectSubmission(?array $cachedResult = null): void {
        $this->roleOnly(['editor']);
        $this->permission('marketing.edit_and_post');
        $branch = $this->requireUserBranchId();
        if (!$this->one('SELECT id FROM core_branches WHERE id=? AND active=1',[$branch])) throw new HttpError(403,'An active branch is required to submit a website post.');
        if ($cachedResult !== null) {
            $entry = $this->one('SELECT id FROM mkt_production_entries WHERE id=? AND submitted_by_id=? AND branch_id=?',[(int)($cachedResult['id']??0),$this->uid(),$branch]);
            if (!$entry) throw new HttpError(404,'Submission not found.');
        }
    }
    private function enqueueMarketingSubmission(int $id): array {
        $entry = $this->marketingDto($this->record('mkt_production_entries',$id));
        $this->execute('INSERT INTO mkt_submission_outbox(entry_id,payload_json) VALUES (?,?)',[$id,json_encode($entry,JSON_THROW_ON_ERROR)]);
        return $entry;
    }
    private function directMarketingSubmission(array $body): array {
        $this->authorizeDirectSubmission();
        $type = $body['propertyType'] ?? '';
        if (!in_array($type,['Villa','Block','Building','Apartment'],true)) throw new InvalidArgumentException('Choose property type.');
        $name = Domain::text($body['customerName']??null,160);
        $address = Domain::text($body['address']??null,255);
        $serial = Domain::text($body['serialNumber']??null,80);
        $note = Domain::text($body['propertyInfoNote']??null);
        $photos = $body['photos'] ?? null;
        if (!is_array($photos) || !array_is_list($photos) || count($photos)!==5) throw new InvalidArgumentException('Exactly five distinct photos required.');
        foreach ($photos as $photo) {
            if (!is_string($photo)) throw new InvalidArgumentException('Exactly five distinct photos required.');
            $this->fileReference($photo,'marketing');
        }
        if (count(array_unique($photos))!==5) throw new InvalidArgumentException('Exactly five distinct photos required.');
        $platform = $body['platform'] ?? '';
        if (!in_array($platform,['Facebook','YouTube','Instagram'],true)) throw new InvalidArgumentException('Choose social platform.');
        if ($this->one('SELECT id FROM mkt_production_entries WHERE serial_number=?',[$serial])) throw new HttpError(409,'This submission serial number is already in use.');
        try {
            $this->execute("INSERT INTO mkt_production_entries(branch_id,customer_name,address,property_type,submitted_by_id,editor_id,serial_number,property_info_note,photos_json,platform,stage) VALUES (?,?,?,?,?,?,?,?,?,?,'posted')",[$this->requireUserBranchId(),$name,$address,$type,$this->uid(),$this->uid(),$serial,$note,json_encode($photos,JSON_THROW_ON_ERROR),$platform]);
        } catch (\PDOException $error) {
            if ($error->getCode()==='23000') throw new HttpError(409,'This submission serial number is already in use.');
            throw $error;
        }
        $id = (int)$this->db->lastInsertId();
        $entry = $this->enqueueMarketingSubmission($id);
        $this->audit('marketing.direct_submission',$id,json_encode(['destination'=>'website-admin-review','source'=>'editor_direct'],JSON_THROW_ON_ERROR));
        return $entry;
    }
}
