<?php
declare(strict_types=1);
namespace Staff;
use InvalidArgumentException;

/** Task access follows the assignment and the current staff branch, never a client role flag. */
final class TaskExchangeRules {
    public static function canRead(array $task, array $actor): bool {
        if (($actor['role'] ?? '') === 'ceo') return true;
        if (!(int)($actor['branch_id'] ?? 0) || (int)$actor['branch_id'] !== (int)$task['branch_id']) return false;
        return (int)$task['assignee_id'] === (int)$actor['id']
            || (int)$task['assigned_by'] === (int)$actor['id']
            || ($actor['role'] ?? '') === 'manager';
    }
    public static function direction(array $task, array $actor, mixed $direction): string {
        if (!self::canRead($task, $actor)) throw new HttpError(404, 'Task not found.');
        $own = (int)$task['assignee_id'] === (int)$actor['id'];
        if ($direction === 'submission' && $own) return 'submission';
        $reviewer = (int)$task['assigned_by'] === (int)$actor['id'] || in_array($actor['role'], ['ceo', 'manager'], true);
        if (!$own && $reviewer && in_array($direction, ['assignment', 'review'], true)) return $direction;
        // Self-assigned tasks may include a brief when created, but subsequent files are submissions.
        if ($direction === 'assignment' && (int)$task['assigned_by'] === (int)$actor['id']) return 'assignment';
        throw new HttpError(403, 'This account cannot submit this task file direction.');
    }
    public static function progress(mixed $value): int {
        if (!is_int($value) || $value < 0 || $value > 100) throw new InvalidArgumentException('Task progress must be a whole percentage from 0 to 100.');
        return $value;
    }
}

trait TaskExchange {
    /** Recheck current authorization even when a mutation can return an idempotent cached result. */
    private function authorizeTaskMutation(string $route, array $body): void {
        if (!preg_match('#^tasks/(\d+)(?:/(progress|attachments))?$#D', $route, $match)) return;
        $task = $this->exchangeTask((int)$match[1], true);
        $action = $match[2] ?? 'status';
        if ($action === 'attachments') {
            TaskExchangeRules::direction($task,$this->user,$body['direction'] ?? null);
        } elseif ((int)$task['assignee_id'] !== $this->uid()) {
            throw new HttpError($action === 'status' ? 404 : 403, 'Only the task assignee can update this task.');
        }
        // State and optimistic-version checks belong to the operation, not a successful retry.
    }

    private function taskBranchActive(): bool {
        if ($this->isGlobalRole()) return true;
        $branch = $this->userBranchId();
        return $branch > 0 && (bool)$this->one('SELECT id FROM core_branches WHERE id=? AND active=1',[$branch]);
    }
    private function exchangeTask(int $id, bool $lock = false): array {
        $this->permission('core.tasks.read_own');
        if (!$this->taskBranchActive()) throw new HttpError(403,'Active branch access is required for tasks.');
        $task = $this->one('SELECT * FROM core_management_tasks WHERE id=?'.($lock ? ' FOR UPDATE' : ''), [$id]);
        if (!$task || !TaskExchangeRules::canRead($task, $this->user)) throw new HttpError(404, 'Task not found.');
        return $task;
    }
    private function taskEnhancement(array $task): array {
        $attachments = $this->query('SELECT a.*,u.name AS uploader_name,u.role AS uploader_role,f.file_name FROM core_task_attachments a JOIN core_users u ON u.id=a.uploaded_by JOIN core_private_files f ON f.id=a.file_id WHERE a.task_id=? ORDER BY a.created_at,a.id', [(int)$task['id']]);
        return [
            'progressPercent' => $task['status'] === 'completed' ? 100 : (int)($task['progress_percent'] ?? 0),
            'progressUpdatedAt' => Domain::iso($task['progress_updated_at'] ?? null),
            'progressUpdatedBy' => $task['progress_updated_by'] ?? null,
            'version' => (int)$task['version'],
            'attachments' => array_map(fn($a) => [
                'id' => $a['id'], 'taskId' => (int)$a['task_id'], 'fileName' => $a['file_name'],
                'url' => '/staff-api/v1/files/'.$a['file_id'], 'direction' => $a['direction'],
                'uploadedByName' => $a['uploader_name'], 'uploadedByRole' => $a['uploader_role'],
                'uploadedAt' => Domain::iso($a['created_at']), 'note' => $a['note'] ?: null,
            ], $attachments),
        ];
    }
    private function taskEnhancementRead(int $id): array {
        return $this->taskEnhancement($this->exchangeTask($id));
    }
    private function taskProgress(int $id, array $body): array {
        $task = $this->exchangeTask($id, true);
        if ((int)$task['assignee_id'] !== $this->uid()) throw new HttpError(403, 'Only the task assignee can update progress.');
        if (!in_array($task['status'], ['todo','in_progress'], true)) throw new HttpError(409, 'This task is no longer active.');
        $this->version($task, $body);
        $percent = TaskExchangeRules::progress($body['progressPercent'] ?? null);
        $this->execute('UPDATE core_management_tasks SET progress_percent=?,progress_updated_at=?,progress_updated_by=?,version=version+1 WHERE id=?', [$percent,$this->now,$this->user['name'],$id]);
        $this->audit('task.progress_updated',$id,json_encode(['percent'=>$percent]));
        return $this->taskEnhancement($this->record('core_management_tasks',$id));
    }
    private function taskAttachment(int $id, array $body): array {
        $task = $this->exchangeTask($id, true);
        if ($task['status'] === 'cancelled') throw new HttpError(409, 'This task was cancelled.');
        $direction = TaskExchangeRules::direction($task,$this->user,$body['direction'] ?? null);
        $count = (int)$this->one('SELECT COUNT(*) AS n FROM core_task_attachments WHERE task_id=?',[$id])['n'];
        if ($count >= 100) throw new HttpError(409,'This task already has 100 attached files.');
        $name = basename(Domain::text($body['fileName'] ?? null,255));
        $note = isset($body['note']) && $body['note'] !== '' ? Domain::text($body['note'],240) : '';
        if (!is_string($body['dataUrl'] ?? null) || !preg_match('#^data:[a-zA-Z0-9.+/-]+;base64,(.+)$#sD',$body['dataUrl'],$m)) throw new InvalidArgumentException('Base64 file required.');
        $data = base64_decode($m[1],true);
        if ($data === false || strlen($data) === 0 || strlen($data) > 8388608) throw new InvalidArgumentException('File must be at most 8 MB.');
        $mime = (new \finfo(FILEINFO_MIME_TYPE))->buffer($data);
        if (!in_array($mime,['image/jpeg','image/png','image/webp','application/pdf','application/zip','application/x-zip-compressed'],true)) throw new InvalidArgumentException('Unsupported task file format.');
        if (str_starts_with($mime,'image/') && @getimagesizefromstring($data) === false) throw new InvalidArgumentException('Invalid image.');
        $fileId = bin2hex(random_bytes(16)); $attachmentId = bin2hex(random_bytes(16));
        $this->execute('INSERT INTO core_private_files(id,owner_id,purpose,file_name,mime,byte_size,content) VALUES (?,?,?,?,?,?,?)',[$fileId,$this->uid(),'task',$name,$mime,strlen($data),$data]);
        $this->execute('INSERT INTO core_task_attachments(id,task_id,file_id,direction,uploaded_by,note,created_at) VALUES (?,?,?,?,?,?,?)',[$attachmentId,$id,$fileId,$direction,$this->uid(),$note,$this->now]);
        $this->audit('task.file_attached',$id,json_encode(['fileId'=>$fileId,'direction'=>$direction]));
        return $this->taskEnhancement($task);
    }
    private function canDownloadTaskFile(string $fileId): bool {
        $task = $this->one('SELECT t.* FROM core_management_tasks t JOIN core_task_attachments a ON a.task_id=t.id WHERE a.file_id=?',[$fileId]);
        return $task !== null && $this->taskBranchActive() && $this->hasPermission('core.tasks.read_own') && TaskExchangeRules::canRead($task,$this->user);
    }
}
