variable "name" {
  description = "Lambda function name."
  type        = string
}

variable "role_arn" {
  description = "Execution role ARN."
  type        = string
}

variable "zip_path" {
  description = "Path to the deployment ZIP."
  type        = string
}

variable "handler" {
  description = "Handler or Web Adapter startup script."
  type        = string
}

variable "layers" {
  description = "Lambda layer ARNs."
  type        = list(string)
  default     = []
}

variable "memory_size" {
  description = "Function memory in MiB."
  type        = number
}

variable "timeout" {
  description = "Function timeout in seconds."
  type        = number
}

variable "reserved_concurrency" {
  description = "Max simultaneous executions."
  type        = number
}

variable "environment" {
  description = "Non-secret Lambda environment variables."
  type        = map(string)
}

variable "subnet_ids" {
  description = "Private Lambda subnet IDs."
  type        = list(string)
}

variable "security_group_id" {
  description = "Lambda security group ID."
  type        = string
}

variable "log_retention_days" {
  description = "CloudWatch log retention in days."
  type        = number
}
