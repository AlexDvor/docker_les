resource "aws_route_table" "app" {
  vpc_id = aws_vpc.main.id
  tags = {
    Name = "task-manager-dev-app"
  }
}

resource "aws_route_table" "db" {
  vpc_id = aws_vpc.main.id
  tags = {
    Name = "task-manager-dev-db"
  }
}

resource "aws_route_table_association" "private_app_a" {
  subnet_id      = aws_subnet.private_app_a.id
  route_table_id = aws_route_table.app.id
}

resource "aws_route_table_association" "private_app_b" {
  subnet_id      = aws_subnet.private_app_b.id
  route_table_id = aws_route_table.app.id
}

resource "aws_route_table_association" "isolated_db_a" {
  subnet_id      = aws_subnet.isolated_db_a.id
  route_table_id = aws_route_table.db.id
}

resource "aws_route_table_association" "isolated_db_b" {
  subnet_id      = aws_subnet.isolated_db_b.id
  route_table_id = aws_route_table.db.id
}