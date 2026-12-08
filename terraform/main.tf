
module "vpc" {
  source              = "./modules/vpc"
  cidr_block          = "10.0.0.0/16"
  availability_zone_a = "eu-west-1a"
  availability_zone_b = "eu-west-1b"


}




