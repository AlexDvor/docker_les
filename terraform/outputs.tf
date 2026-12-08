output "frontend_url" {
  value = "https://${module.cloudfront.domain_name}"
}

output "frontend_bucket_name" {
  value = module.frontend.bucket_name
}

output "cloudfront_distribution_id" {
  value = module.cloudfront.distribution_id
}

output "api_endpoint" {
  value = module.api.endpoint
}

output "rds_address" {
  description = "Private PostgreSQL DNS endpoint."
  value       = module.rds.address
}

output "migration_function_name" {
  value = one(module.migration[*].function_name)
}
