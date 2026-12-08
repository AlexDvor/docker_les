variable "cidr_block" {
    description = "Ipv4 address range for th VPC "
    type       = string
   
}

variable "availability_zone_a" {    
    description = "Availability Zone for subnets in zone A"
    type       = string

  
}

variable "availability_zone_b" {
  description = "Availability Zone for subnets in zone B"
  type        = string
}