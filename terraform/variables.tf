variable "aws_region" {
  description = "AWS region for the Task Manager infrastructure"
  type        = string
  default     = "eu-west-1"
}

variable "vpc_cidr_block" {
  default = "10.0.0.0/16"
  type    = string
}


