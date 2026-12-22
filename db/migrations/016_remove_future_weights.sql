-- A weight dated in the future counted as the newest, so later real weights never updated the profile.
DELETE FROM weight_logs WHERE log_date > current_date + 1;
