locals {
  name    = "task-manager-dev"
  db_user = "task_manager_app"
  db_port = 5432
  tags = {
    Project     = "task-manager"
    Environment = "dev"
    ManagedBy   = "Terraform"
  }
}
