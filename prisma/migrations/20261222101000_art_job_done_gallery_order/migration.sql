-- Add plain secondary indexes without rebuilding the table or blocking concurrent DML.
ALTER TABLE `ArtJob`
    ADD INDEX `ArtJob_status_updatedAt_id_idx` (`status`, `updatedAt`, `id`),
    ADD INDEX `ArtJob_userId_status_updatedAt_id_idx` (`userId`, `status`, `updatedAt`, `id`),
    ALGORITHM=INPLACE,
    LOCK=NONE;
