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

  validation {
    condition     = length(var.jwt_secret_key) >= 32 && lower(var.jwt_secret_key) != "my-secret-key"
    error_message = "jwt_secret_key must be a random value of at least 32 characters. Make one with: python -c \"import secrets; print(secrets.token_urlsafe(48))\""
  }
}

variable "mongo_password" {
  description = "password for the emsadmin MongoDB user - must differ from jwt_secret_key"
  type = string
  sensitive = true

  validation {
    # Letters, digits, - and _ only: it is placed inside a shell script and a connection URL
    condition     = can(regex("^[A-Za-z0-9_-]{24,}$", var.mongo_password))
    error_message = "mongo_password must be at least 24 characters of letters, digits, - and _. Make one with: python -c \"import secrets; print(secrets.token_urlsafe(32))\""
  }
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
  description = "Number of bcrypt hashing rounds (12 is the usual production cost)"
  type = number
  default = 12
}
