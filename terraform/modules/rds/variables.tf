variable "name" {
  description = "RDS instance and subnet group name."
  type        = string
}

variable "subnet_ids" {
  description = "Private DB subnets in distinct Availability Zones."
  type        = list(string)
}

variable "security_group_id" {
  description = "Security group for PostgreSQL."
  type        = string
}

variable "instance_class" {
  description = "Orderable RDS instance class."
  type        = string
}

variable "allocated_storage" {
  description = "RDS storage in GiB."
  type        = number
}

variable "deletion_protection" {
  description = "Protect the database against deletion."
  type        = bool
}
