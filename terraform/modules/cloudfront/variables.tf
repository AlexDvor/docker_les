variable "name" {
  description = "CloudFront distribution comment and OAC name."
  type        = string
}

variable "s3_origin_domain_name" {
  description = "S3 regional REST endpoint."
  type        = string
}

variable "api_origin_domain_name" {
  description = "HTTP API origin domain without a scheme."
  type        = string
}
