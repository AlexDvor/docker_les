output "vpc_id" {
  description = "ID of the VPC"
  value       = aws_vpc.main.id
}

output "app_subnet_ids" {
  value = [aws_subnet.private_app_a.id, aws_subnet.private_app_b.id]
}

output "db_subnet_ids" {
  value = [aws_subnet.isolated_db_a.id, aws_subnet.isolated_db_b.id]
}


