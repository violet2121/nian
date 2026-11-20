import { cloudCall } from '@/utils/cloud'

export interface BackupMeta {
  size: number
  updatedAt: number
}

/** 上传整包备份到云端（覆盖上一份） */
export function uploadBackup(token: string, payload: string): Promise<BackupMeta> {
  return cloudCall<BackupMeta>('backup-data', { token, payload })
}

/** 拉取云端备份，返回原始 JSON 字符串 */
export function downloadBackup(token: string): Promise<{ payload: string; updatedAt: number }> {
  return cloudCall<{ payload: string; updatedAt: number }>('restore-data', { token })
}

/** 只读取备份元信息（上次时间/大小），不下载备份内容 */
export function fetchBackupMeta(token: string): Promise<BackupMeta> {
  return cloudCall<BackupMeta>('backup-meta', { token })
}
