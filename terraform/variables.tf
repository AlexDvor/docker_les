variable "aws_region" {
  description = "AWS region for the Task Manager infrastructure"
  type        = string
  default     = "eu-west-1"

  validation {
    condition     = var.aws_region == "eu-west-1"
    error_message = "This configuration uses VPC subnets in eu-west-1."
  }
}

variable "db_instance_class" {
  description = "RDS PostgreSQL 17 instance class confirmed for eu-west-1."
  type        = string
}

variable "db_allocated_storage" {
  description = "Initial gp3 RDS storage in GiB."
  type        = number
  default     = 20
}

variable "db_deletion_protection" {
  description = "Require deliberately disabling RDS deletion protection before teardown."
  type        = bool
  default     = true
}

variable "backend_zip_path" {
  description = "Path to the built Linux backend ZIP, relative to terraform/ unless absolute."
  type        = string
}

variable "migration_zip_path" {
  description = "Optional migration ZIP path. Omit to keep the temporary Lambda and endpoint disabled."
  type        = string
  default     = null
}

variable "api_auth_mode" {
  description = "Use iam for signed requests or jwt for browser sign-in."
  type        = string
  default     = "jwt"
  nullable    = false

  validation {
    condition     = contains(["iam", "jwt"], var.api_auth_mode)
    error_message = "Use iam or jwt."
  }
}

variable "jwt_issuer" {
  description = "HTTPS issuer of Task Manager access tokens."
  type        = string
  default     = null

  validation {
    condition     = var.api_auth_mode != "jwt" || (can(regex("^https://[^/?# ]+(/[^?# ]*)?$", var.jwt_issuer)) && !can(regex("^https://issuer\\.example\\.com(/|$)", lower(var.jwt_issuer))))
    error_message = "Use the HTTPS issuer URL of your OIDC provider and replace the example issuer."
  }
}

variable "jwt_audiences" {
  description = "Allowed audiences for Task Manager access tokens."
  type        = list(string)
  default     = []
  nullable    = false

  validation {
    condition     = var.api_auth_mode != "jwt" || (length(var.jwt_audiences) > 0 && alltrue([for audience in var.jwt_audiences : trimspace(audience) != ""]))
    error_message = "Set at least one non-empty JWT audience."
  }
}

variable "jwt_scopes" {
  description = "Accepted authorization scopes. Configure the issuer to grant them only to authorized users."
  type        = list(string)
  default     = []
  nullable    = false

  validation {
    condition     = var.api_auth_mode != "jwt" || (length(var.jwt_scopes) > 0 && alltrue([for scope in var.jwt_scopes : trimspace(scope) != ""]))
    error_message = "Set at least one non-empty JWT access scope."
  }
}

variable "budget_monthly_usd" {
  description = "Monthly account-level AWS Budget amount in USD."
  type        = number

  validation {
    condition     = var.budget_monthly_usd > 0
    error_message = "The monthly budget must be positive."
  }
}

variable "budget_email" {
  description = "Email address for AWS Budgets notifications."
  type        = string

  validation {
    condition     = can(regex("^[^@ ]+@[^@ ]+[.][^@ ]+$", var.budget_email)) && lower(var.budget_email) != "replace-me@example.com"
    error_message = "Provide a valid budget notification email address."
  }
}

variable "log_retention_days" {
  description = "CloudWatch log retention in days."
  type        = number
  default     = 14
}

variable "backend_reserved_concurrency" {
  description = "Reserved executions for the API Lambda, or -1 to use the account pool."
  type        = number
  default     = 2

  validation {
    condition     = var.backend_reserved_concurrency == -1 || (var.backend_reserved_concurrency > 0 && floor(var.backend_reserved_concurrency) == var.backend_reserved_concurrency)
    error_message = "Use -1 or a positive integer."
  }
}

variable "migration_reserved_concurrency" {
  description = "Reserved executions for the migration Lambda, or -1 to use the account pool."
  type        = number
  default     = 1

  validation {
    condition     = var.migration_reserved_concurrency == -1 || (var.migration_reserved_concurrency > 0 && floor(var.migration_reserved_concurrency) == var.migration_reserved_concurrency)
    error_message = "Use -1 or a positive integer."
  }
}

