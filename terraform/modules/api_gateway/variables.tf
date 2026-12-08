variable "name" {
  description = "HTTP API name."
  type        = string
}

variable "lambda_function_name" {
  description = "Function permitted to receive API requests."
  type        = string
}

variable "lambda_invoke_arn" {
  description = "Lambda integration URI."
  type        = string
}

variable "auth_mode" {
  description = "IAM-signed requests or JWT bearer tokens."
  type        = string
}

variable "jwt_issuer" {
  description = "URL of the trusted OIDC issuer."
  type        = string
}

variable "jwt_audiences" {
  description = "Accepted JWT audiences."
  type        = list(string)
}

variable "jwt_scopes" {
  description = "Accepted API access token scopes."
  type        = list(string)
}

variable "log_retention_days" {
  description = "CloudWatch log retention in days."
  type        = number
}
