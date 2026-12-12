-- Reference data: the four application roles. Registration and authorisation depend on these rows.
INSERT INTO `roles` (`role_id`, `role_name`, `description`) VALUES
  (UUID(), 'ADMIN',        'Relief authority: manages disasters, camps, volunteers and SOS priorities.'),
  (UUID(), 'CAMP_MANAGER', 'Runs one or more relief camps, including stock and distribution.'),
  (UUID(), 'VOLUNTEER',    'Verified helper who takes SOS assignments.'),
  (UUID(), 'CITIZEN',      'Default role for public registration: raises SOS requests.');
