CREATE TABLE `suppliers` (
	`id` varchar(191) NOT NULL,
	`name` varchar(191) NOT NULL,
	`phone` varchar(64),
	`email` varchar(191),
	`address` text,
	`note` text,
	`status` varchar(32) NOT NULL DEFAULT 'active',
	`deleted_at` timestamp,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `suppliers_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `categories` ADD `image_url` text;--> statement-breakpoint
CREATE INDEX `suppliers_status_idx` ON `suppliers` (`status`);