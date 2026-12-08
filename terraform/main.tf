
module "vpc" {
  source              = "./modules/vpc"
  cidr_block          = "10.0.0.0/16"
  availability_zone_a = "eu-west-1a"
  availability_zone_b = "eu-west-1b"


}

module "security_groups" {
  source = "./modules/security_groups"
  vpc_id = module.vpc.vpc_id
}

data "aws_partition" "current" {}
data "aws_caller_identity" "current" {}

module "rds" {
  source              = "./modules/rds"
  name                = local.name
  subnet_ids          = module.vpc.db_subnet_ids
  security_group_id   = module.security_groups.rds_security_group_id
  instance_class      = var.db_instance_class
  allocated_storage   = var.db_allocated_storage
  deletion_protection = var.db_deletion_protection
}

module "iam" {
  source      = "./modules/iam"
  name        = local.name
  region      = var.aws_region
  db_user_arn = "arn:${data.aws_partition.current.partition}:rds-db:${var.aws_region}:${data.aws_caller_identity.current.account_id}:dbuser:${module.rds.resource_id}/${local.db_user}"
}

module "backend" {
  source               = "./modules/lambda"
  name                 = local.name
  role_arn             = module.iam.role_arn
  zip_path             = abspath(var.backend_zip_path)
  handler              = "run.sh"
  layers               = ["arn:${data.aws_partition.current.partition}:lambda:${var.aws_region}:753240598075:layer:LambdaAdapterLayerX86:30"]
  memory_size          = 512
  timeout              = 15
  reserved_concurrency = var.backend_reserved_concurrency
  subnet_ids           = module.vpc.app_subnet_ids
  security_group_id    = module.security_groups.lambda_security_group_id
  log_retention_days   = var.log_retention_days

  environment = {
    AWS_LAMBDA_EXEC_WRAPPER          = "/opt/bootstrap"
    AWS_LWA_PORT                     = "3000"
    AWS_LWA_READINESS_CHECK_PROTOCOL = "tcp"
    PORT                             = "3000"
    NODE_ENV                         = "production"
    PGHOST                           = module.rds.address
    PGPORT                           = tostring(local.db_port)
    PGDATABASE                       = module.rds.database_name
    PGUSER                           = local.db_user
    RDS_CA_BUNDLE_PATH               = "/var/task/certs/global-bundle.pem"
    TASK_MANAGER_DB_AUTH             = "iam"
    TASK_MANAGER_DB_POOL_MAX         = "2"
  }
}

module "api" {
  source               = "./modules/api_gateway"
  name                 = local.name
  lambda_function_name = module.backend.function_name
  lambda_invoke_arn    = module.backend.invoke_arn
  auth_mode            = var.api_auth_mode
  jwt_issuer           = var.jwt_issuer
  jwt_audiences        = var.jwt_audiences
  jwt_scopes           = var.jwt_scopes
  log_retention_days   = var.log_retention_days
}

module "frontend" {
  source      = "./modules/s3"
  bucket_name = "${local.name}-${data.aws_caller_identity.current.account_id}-${var.aws_region}"
}

module "cloudfront" {
  source                 = "./modules/cloudfront"
  name                   = local.name
  s3_origin_domain_name  = module.frontend.origin_domain_name
  api_origin_domain_name = module.api.origin_domain_name
}

resource "aws_s3_bucket_policy" "frontend" {
  bucket = module.frontend.bucket_name

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Sid       = "AllowCloudFrontRead"
      Effect    = "Allow"
      Principal = { Service = "cloudfront.amazonaws.com" }
      Action    = "s3:GetObject"
      Resource  = "${module.frontend.bucket_arn}/*"
      Condition = {
        StringEquals = { "AWS:SourceArn" = module.cloudfront.arn }
      }
    }]
  })
}

resource "aws_budgets_budget" "monthly" {
  name         = "${local.name}-account-monthly"
  budget_type  = "COST"
  limit_amount = tostring(var.budget_monthly_usd)
  limit_unit   = "USD"
  time_unit    = "MONTHLY"

  notification {
    comparison_operator        = "GREATER_THAN"
    threshold                  = 80
    threshold_type             = "PERCENTAGE"
    notification_type          = "ACTUAL"
    subscriber_email_addresses = [var.budget_email]
  }

  notification {
    comparison_operator        = "GREATER_THAN"
    threshold                  = 100
    threshold_type             = "PERCENTAGE"
    notification_type          = "FORECASTED"
    subscriber_email_addresses = [var.budget_email]
  }
}

module "migration" {
  count = var.migration_zip_path == null ? 0 : 1

  source                = "./modules/migration"
  name                  = "${local.name}-migration"
  region                = var.aws_region
  vpc_id                = module.vpc.vpc_id
  subnet_id             = module.vpc.app_subnet_ids[0]
  rds_security_group_id = module.security_groups.rds_security_group_id
  master_secret_arn     = module.rds.master_secret_arn
  db_address            = module.rds.address
  database_name         = module.rds.database_name
  app_db_user           = local.db_user
  zip_path              = var.migration_zip_path == null ? null : abspath(var.migration_zip_path)
  log_retention_days    = var.log_retention_days
  reserved_concurrency  = var.migration_reserved_concurrency
}




