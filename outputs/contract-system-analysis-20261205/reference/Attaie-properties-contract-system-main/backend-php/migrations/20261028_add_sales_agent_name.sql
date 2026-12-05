ALTER TABLE `contracts`
  ADD COLUMN `sales_agent_name` VARCHAR(150) DEFAULT NULL AFTER `total_price`;
