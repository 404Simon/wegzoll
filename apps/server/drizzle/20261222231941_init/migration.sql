CREATE TABLE `match_players` (
	`code` text NOT NULL,
	`user_id` text NOT NULL,
	CONSTRAINT `match_players_pk` PRIMARY KEY(`code`, `user_id`),
	CONSTRAINT `fk_match_players_code_matches_code_fk` FOREIGN KEY (`code`) REFERENCES `matches`(`code`) ON DELETE CASCADE,
	CONSTRAINT `fk_match_players_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE TABLE `matches` (
	`code` text PRIMARY KEY,
	`host_id` text NOT NULL,
	`status` text NOT NULL,
	`settings` text NOT NULL,
	`seats` text NOT NULL,
	`game` text,
	`updated_at` integer NOT NULL,
	CONSTRAINT `fk_matches_host_id_users_id_fk` FOREIGN KEY (`host_id`) REFERENCES `users`(`id`)
);
--> statement-breakpoint
CREATE TABLE `pairings` (
	`token_hash` text PRIMARY KEY,
	`user_id` text NOT NULL,
	`expires_at` integer NOT NULL,
	CONSTRAINT `fk_pairings_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE TABLE `sessions` (
	`token_hash` text PRIMARY KEY,
	`user_id` text NOT NULL,
	`expires_at` integer NOT NULL,
	CONSTRAINT `fk_sessions_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` text PRIMARY KEY,
	`username` text NOT NULL,
	`username_key` text NOT NULL UNIQUE,
	`password_hash` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `match_players_user` ON `match_players` (`user_id`);--> statement-breakpoint
CREATE INDEX `sessions_expires_at` ON `sessions` (`expires_at`);