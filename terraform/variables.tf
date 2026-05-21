variable "student_name" {
    description = "your name in lowercase with hyphens eg john-smith. Must be used to name all the resources named"

    validation {
      condition = can(regex("^[a-z0-9-]+$", var.student_name))
      error_message = "student_name must contain only lowercase letters, numbers, and hyphens."
    }
    
    default = "student-lynberg"
  
}

variable "project_name" {
    description = "the project name = combined with sutdent_name to form resource names"
    default = "ems"
  
}

variable "aws_region" {
    description = "AWS region to deploy resources in"
    type = string
    default = "us-east-1"
  
}

variable "cohort" {
    description = "the cohort identifier tagged on every resource"
    type = string
    default = "fullstack-AWS"

}

variable "jwt_secret_key" {
  description = "secret key for signing jwt tokens - keep this strong and private"
  type = string
  sensitive = true
}

variable "db_name" {
  description = "MongoDB database name"
  type = string
  default = "ems_db"
}

variable "algorithm" {
  description = "JWT signing algorithm"
  type = string
  default = "HS256"
}

variable "access_token_expire_minutes" {
  description = "JWT token expiration in minutes"
  type = number
  default = 30
}

variable "bcrypt_rounds" {
  description = "Number of bcrypt hashing rounds"
  type = number
  default = 4
}