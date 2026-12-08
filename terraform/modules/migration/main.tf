resource "aws_security_group" "migration" {
  name        = var.name
  description = "Temporary private RDS schema migration"
  vpc_id      = var.vpc_id
}

resource "aws_security_group" "secrets" {
  name        = "${var.name}-secrets"
  description = "Secrets Manager endpoint for the migration function"
  vpc_id      = var.vpc_id
}

resource "aws_vpc_security_group_egress_rule" "migration_to_rds" {
  security_group_id            = aws_security_group.migration.id
  referenced_security_group_id = var.rds_security_group_id
  ip_protocol                  = "tcp"
  from_port                    = 5432
  to_port                      = 5432
}

resource "aws_vpc_security_group_ingress_rule" "rds_from_migration" {
  security_group_id            = var.rds_security_group_id
  referenced_security_group_id = aws_security_group.migration.id
  ip_protocol                  = "tcp"
  from_port                    = 5432
  to_port                      = 5432
}

resource "aws_vpc_security_group_egress_rule" "migration_to_secrets" {
  security_group_id            = aws_security_group.migration.id
  referenced_security_group_id = aws_security_group.secrets.id
  ip_protocol                  = "tcp"
  from_port                    = 443
  to_port                      = 443
}

resource "aws_vpc_security_group_ingress_rule" "secrets_from_migration" {
  security_group_id            = aws_security_group.secrets.id
  referenced_security_group_id = aws_security_group.migration.id
  ip_protocol                  = "tcp"
  from_port                    = 443
  to_port                      = 443
}

resource "aws_vpc_endpoint" "secrets" {
  vpc_id              = var.vpc_id
  service_name        = "com.amazonaws.${var.region}.secretsmanager"
  vpc_endpoint_type   = "Interface"
  subnet_ids          = [var.subnet_id]
  security_group_ids  = [aws_security_group.secrets.id]
  private_dns_enabled = true
}

module "iam" {
  source     = "../iam"
  name       = var.name
  region     = var.region
  secret_arn = var.master_secret_arn
}

module "function" {
  source               = "../lambda"
  name                 = var.name
  role_arn             = module.iam.role_arn
  zip_path             = var.zip_path
  handler              = "index.handler"
  memory_size          = 256
  timeout              = 60
  reserved_concurrency = var.reserved_concurrency
  log_retention_days   = var.log_retention_days
  subnet_ids           = [var.subnet_id]
  security_group_id    = aws_security_group.migration.id

  environment = {
    PGHOST                = var.db_address
    PGPORT                = "5432"
    PGDATABASE            = var.database_name
    RDS_MASTER_SECRET_ARN = var.master_secret_arn
    TASK_MANAGER_DB_USER  = var.app_db_user
    RDS_CA_BUNDLE_PATH    = "/var/task/certs/global-bundle.pem"
  }

  depends_on = [
    aws_vpc_endpoint.secrets,
    aws_vpc_security_group_egress_rule.migration_to_rds,
    aws_vpc_security_group_ingress_rule.rds_from_migration,
    aws_vpc_security_group_egress_rule.migration_to_secrets,
    aws_vpc_security_group_ingress_rule.secrets_from_migration
  ]
}
