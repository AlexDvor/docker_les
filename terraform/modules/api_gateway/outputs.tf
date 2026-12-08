output "id" {
  value = aws_apigatewayv2_api.this.id
}

output "endpoint" {
  value = aws_apigatewayv2_api.this.api_endpoint
}

output "origin_domain_name" {
  value = trimprefix(aws_apigatewayv2_api.this.api_endpoint, "https://")
}
