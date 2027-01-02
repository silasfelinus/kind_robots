CREATE DATABASE kr_studio_private_approval_fixture;
USE kr_studio_private_approval_fixture;
CREATE TABLE `User` (id INT NOT NULL PRIMARY KEY) ENGINE=InnoDB;
INSERT INTO `User` (id) VALUES (1), (2);
CREATE TABLE ArtJob (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  userId INT NOT NULL, status VARCHAR(191) NOT NULL, engine VARCHAR(191) NOT NULL,
  projectSlug VARCHAR(191) NOT NULL, attemptFingerprint VARCHAR(64), payload LONGTEXT NOT NULL,
  INDEX owner_attempt (userId, attemptFingerprint)
) ENGINE=InnoDB;
CREATE TABLE StudioApprovalProofMarker (id INT NOT NULL PRIMARY KEY) ENGINE=InnoDB;
INSERT INTO StudioApprovalProofMarker (id) VALUES (252225);
