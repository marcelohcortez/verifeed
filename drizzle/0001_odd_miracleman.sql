CREATE TABLE `digestRuns` (
	`id` int AUTO_INCREMENT NOT NULL,
	`slotKey` varchar(100) NOT NULL,
	`type` enum('automatic','manual') NOT NULL DEFAULT 'manual',
	`status` enum('queued','running','completed','partial','failed') NOT NULL DEFAULT 'queued',
	`articleCount` int NOT NULL DEFAULT 0,
	`storyCount` int NOT NULL DEFAULT 0,
	`updatedStoryCount` int NOT NULL DEFAULT 0,
	`errorCount` int NOT NULL DEFAULT 0,
	`deliveryStatus` enum('not_sent','sent','failed') NOT NULL DEFAULT 'not_sent',
	`errorMessage` text,
	`startedAt` timestamp,
	`finishedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `digestRuns_id` PRIMARY KEY(`id`),
	CONSTRAINT `digestRuns_slotKey_unique` UNIQUE(`slotKey`)
);
--> statement-breakpoint
CREATE TABLE `references` (
	`id` int AUTO_INCREMENT NOT NULL,
	`storyId` int NOT NULL,
	`versionId` int,
	`sourceArticleId` int,
	`publisher` varchar(180) NOT NULL,
	`title` text NOT NULL,
	`url` text NOT NULL,
	`publishedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `references_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `sourceArticles` (
	`id` int AUTO_INCREMENT NOT NULL,
	`sourceId` int NOT NULL,
	`title` text NOT NULL,
	`canonicalUrl` text NOT NULL,
	`urlHash` varchar(128) NOT NULL,
	`description` text,
	`originalLanguage` varchar(40) NOT NULL DEFAULT 'English',
	`publisher` varchar(180) NOT NULL,
	`publishedAt` timestamp,
	`imageUrl` text,
	`retrievedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `sourceArticles_id` PRIMARY KEY(`id`),
	CONSTRAINT `sourceArticles_urlHash_unique` UNIQUE(`urlHash`)
);
--> statement-breakpoint
CREATE TABLE `sources` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(180) NOT NULL,
	`url` text NOT NULL,
	`type` enum('rss','discovery','official','specialist','local') NOT NULL DEFAULT 'rss',
	`country` varchar(80),
	`language` varchar(40) NOT NULL DEFAULT 'English',
	`active` boolean NOT NULL DEFAULT true,
	`lastRetrievedAt` timestamp,
	`status` enum('healthy','degraded','offline','untested') NOT NULL DEFAULT 'untested',
	`failureCount` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `sources_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `stories` (
	`id` int AUTO_INCREMENT NOT NULL,
	`topicId` int NOT NULL,
	`slug` varchar(220) NOT NULL,
	`title` varchar(240) NOT NULL,
	`status` enum('developing','active','stable','resolved','uncertain') NOT NULL DEFAULT 'developing',
	`summary` text NOT NULL,
	`sourceCount` int NOT NULL DEFAULT 1,
	`importanceScore` int NOT NULL DEFAULT 50,
	`lastUpdatedAt` timestamp NOT NULL DEFAULT (now()),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `stories_id` PRIMARY KEY(`id`),
	CONSTRAINT `stories_slug_unique` UNIQUE(`slug`)
);
--> statement-breakpoint
CREATE TABLE `storySources` (
	`id` int AUTO_INCREMENT NOT NULL,
	`storyId` int NOT NULL,
	`sourceArticleId` int NOT NULL,
	`relationship` enum('primary','corroboration','disagreement','context','correction') NOT NULL DEFAULT 'corroboration',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `storySources_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `storyUpdates` (
	`id` int AUTO_INCREMENT NOT NULL,
	`storyId` int NOT NULL,
	`updateDate` timestamp NOT NULL DEFAULT (now()),
	`content` text NOT NULL,
	`sourceCount` int NOT NULL DEFAULT 1,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `storyUpdates_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `storyVersions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`storyId` int NOT NULL,
	`versionNumber` int NOT NULL,
	`whatHappened` text NOT NULL,
	`whatIsConfirmed` text NOT NULL,
	`differentAccounts` text NOT NULL,
	`context` text NOT NULL,
	`whatRemainsUncertain` text NOT NULL,
	`referencesText` text NOT NULL,
	`generatedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `storyVersions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `topics` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(160) NOT NULL,
	`slug` varchar(180) NOT NULL,
	`description` text NOT NULL,
	`keywords` text NOT NULL,
	`exclusions` text NOT NULL,
	`languages` text NOT NULL,
	`regions` text NOT NULL,
	`priority` int NOT NULL DEFAULT 50,
	`articleLimit` int NOT NULL DEFAULT 8,
	`active` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `topics_id` PRIMARY KEY(`id`),
	CONSTRAINT `topics_slug_unique` UNIQUE(`slug`)
);
