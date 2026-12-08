variable "name" {
  description = "Lambda function and execution role name."
  type        = string
}

variable "region" {
  description = "AWS deployment region."
  type        = string
}

variable "db_user_arn" {
  description = "Optional RDS IAM database user ARN."
  type        = string
  default     = null
}

variable "secret_arn" {
  description = "Optional Secrets Manager secret ARN for the migration role."
  type        = string
  default     = null
}
