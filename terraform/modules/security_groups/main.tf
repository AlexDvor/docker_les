resource "aws_security_group" "lambda" {
  name        = "task-manager-dev-lambda"
  description = "Security group for the Task Manager Lambda function"
  vpc_id      = var.vpc_id
}

resource "aws_security_group" "rds" {
  name        = "task-manager-dev-rds"
  description = "Security group for the Task Manager PostgreSQL instance"
  vpc_id      = var.vpc_id
}