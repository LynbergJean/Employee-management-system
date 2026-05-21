output "cloudfront_url" {
    description = "Frontend URL - open this in the browser"
    value = "https://${aws_cloudfront_distribution.cdn.domain_name}"
}

output "api_url" {
    description = "API Gateway URL - set as VITE_API_BASE_URL in frontend .env file"
    value = aws_apigatewayv2_stage.default.invoke_url
}

output "s3_bucket" {
    description = "S3 bucket name - Used when syncing the frontend build"
    value = aws_s3_bucket.frontend.bucket
  
}

output "lambda_function_name" {
    description = "Lambda function name - used to uload backend zip"
    value = aws_lambda_function.api.function_name
  
}

output "cloudfront_distribution_id" {
    description = "Cloudfront Distribution id - used to invalidate cache after display"
    value = aws_cloudfront_distribution.cdn.id
}

output "mongo_public_ip"{
    description = "MongoDB ec2 public IP- use this t ssh the instance"
    value = aws_instance.mongodb.public_ip
}

output "mongo_private_ip"{
    description = "MongoDB ec2 private IP- use this in the backend config to connect to the database"
    value = aws_instance.mongodb.private_ip
}


output "ssh_command" {
    description = "SSH command to connect to MongoDB instance"
    value = "ssh -i ${var.student_name}-${var.project_name}-key.pem ubuntu@${aws_instance.mongodb.public_ip}"
}
