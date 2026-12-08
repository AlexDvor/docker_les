variable "name" {
  description = "Migration function and execution role name."
  type        = string
}

variable "region" {
  description = "AWS deployment region."
  type        = string
}

variable "vpc_id" {
  description = "ID of the VPC hosting RDS."
  type        = string
}

variable "subnet_id" {
  description = "Private subnet for the function and Secrets Manager endpoint."
  type        = string
}

variable "rds_security_group_id" {
  description = "Security group for PostgreSQL."
  type        = string
}

variable "master_secret_arn" {
  description = "RDS-managed master secret read by the migration function."
  type        = string
}

variable "db_address" {
  description = "RDS hostname."
  type        = string
}

variable "database_name" {
  description = "Name of the PostgreSQL database."
  type        = string
}

variable "app_db_user" {
  description = "IAM-authenticated PostgreSQL role to provision."
  type        = string
}

variable "zip_path" {
  description = "Path to the migration deployment ZIP."
  type        = string
}

variable "log_retention_days" {
  description = "CloudWatch log retention in days."
  type        = number
}

variable "reserved_concurrency" {
  description = "Reserved Lambda executions, or -1 to use the account pool."
  type        = number
}
