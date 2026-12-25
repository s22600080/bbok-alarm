CREATE TABLE `bbokActivityLogs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`ownerKey` varchar(128) NOT NULL,
	`reminderId` int,
	`eventType` enum('show','hold','quiet_inbox','hide_secure','blocked','opened','snoozed','completed','gap_flush') NOT NULL,
	`contextMode` enum('home','chat','video','game','finance') NOT NULL DEFAULT 'home',
	`reason` varchar(240) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `bbokActivityLogs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `bbokProfiles` (
	`id` int AUTO_INCREMENT NOT NULL,
	`ownerKey` varchar(128) NOT NULL,
	`characterName` varchar(40) NOT NULL DEFAULT '뾱이',
	`personality` enum('friendly','calm','energetic','minimal') NOT NULL DEFAULT 'friendly',
	`partsJson` text NOT NULL,
	`spotX` int NOT NULL DEFAULT 16,
	`spotY` int NOT NULL DEFAULT 112,
	`seeded` boolean NOT NULL DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `bbokProfiles_id` PRIMARY KEY(`id`),
	CONSTRAINT `bbokProfiles_ownerKey_unique` UNIQUE(`ownerKey`)
);
--> statement-breakpoint
CREATE TABLE `bbokReminders` (
	`id` int AUTO_INCREMENT NOT NULL,
	`ownerKey` varchar(128) NOT NULL,
	`appLabel` varchar(60) NOT NULL,
	`appCategory` enum('messenger','mail','calendar','call','delivery','todo','promo','finance') NOT NULL DEFAULT 'todo',
	`title` varchar(160) NOT NULL,
	`body` text NOT NULL,
	`grade` enum('A','B','C','D') NOT NULL DEFAULT 'B',
	`state` enum('unread','read','waiting','done') NOT NULL DEFAULT 'unread',
	`isSensitive` boolean NOT NULL DEFAULT false,
	`isSecureApp` boolean NOT NULL DEFAULT false,
	`scheduledFor` timestamp,
	`snoozedUntil` timestamp,
	`repeatRule` enum('none','daily','weekdays','weekly') NOT NULL DEFAULT 'none',
	`remindCount` int NOT NULL DEFAULT 0,
	`duplicateCount` int NOT NULL DEFAULT 1,
	`completedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `bbokReminders_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `bbokSettings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`ownerKey` varchar(128) NOT NULL,
	`overlayEnabled` boolean NOT NULL DEFAULT true,
	`gapDeliveryEnabled` boolean NOT NULL DEFAULT true,
	`minDelayMinutes` int NOT NULL DEFAULT 2,
	`backoffMinutes` int NOT NULL DEFAULT 15,
	`maxReminders` int NOT NULL DEFAULT 3,
	`minOverlayGrade` enum('A','B','C') NOT NULL DEFAULT 'B',
	`dndEnabled` boolean NOT NULL DEFAULT false,
	`dndStart` varchar(8) NOT NULL DEFAULT '23:00',
	`dndEnd` varchar(8) NOT NULL DEFAULT '07:30',
	`dndAllowUrgent` boolean NOT NULL DEFAULT true,
	`holdInDistracting` boolean NOT NULL DEFAULT true,
	`hideInSecureApps` boolean NOT NULL DEFAULT true,
	`maskSensitive` boolean NOT NULL DEFAULT true,
	`hidePreview` boolean NOT NULL DEFAULT false,
	`keepOriginalNotice` boolean NOT NULL DEFAULT true,
	`retentionDays` int NOT NULL DEFAULT 7,
	`blockedAppsJson` text NOT NULL,
	`secureAppsJson` text NOT NULL,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `bbokSettings_id` PRIMARY KEY(`id`),
	CONSTRAINT `bbokSettings_ownerKey_unique` UNIQUE(`ownerKey`)
);
