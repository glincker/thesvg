# Example: icons for an AWS architecture diagram

This example shows the theSVG skill turning a short system description into the AWS icon for each component, ready to place in a diagram or in docs.

## Prompt

> We're documenting our photo-sharing app on AWS. Users hit our domain through Route 53 and CloudFront. The web app is static files in S3. Sign-in goes through Cognito. API calls go through API Gateway to Lambda functions, which read and write to DynamoDB. Image processing runs async: Lambda drops a job on SQS and a worker Lambda picks it up. Everything logs to CloudWatch. Give me the right icon for each piece so I can drop them into our architecture diagram.

## What Claude returns

Claude matches each component to its slug in the theSVG registry and returns the AWS icon URL:

| Icon | Component | Role in the system | theSVG slug |
|---|---|---|---|
| <img src="https://thesvg.org/icons/aws-amazon-route-53/default.svg" width="32" height="32" alt="Amazon Route 53" /> | Amazon Route 53 | DNS for the app domain | `aws-amazon-route-53` |
| <img src="https://thesvg.org/icons/aws-amazon-cloudfront/default.svg" width="32" height="32" alt="Amazon CloudFront" /> | Amazon CloudFront | CDN in front of the web app | `aws-amazon-cloudfront` |
| <img src="https://thesvg.org/icons/aws-amazon-simple-storage-service/default.svg" width="32" height="32" alt="Amazon S3" /> | Amazon S3 | Hosts the static web app | `aws-amazon-simple-storage-service` |
| <img src="https://thesvg.org/icons/aws-amazon-cognito/default.svg" width="32" height="32" alt="Amazon Cognito" /> | Amazon Cognito | User sign-in | `aws-amazon-cognito` |
| <img src="https://thesvg.org/icons/aws-amazon-api-gateway/default.svg" width="32" height="32" alt="Amazon API Gateway" /> | Amazon API Gateway | Public API entry point | `aws-amazon-api-gateway` |
| <img src="https://thesvg.org/icons/aws-aws-lambda/default.svg" width="32" height="32" alt="AWS Lambda" /> | AWS Lambda | API handlers and the image worker | `aws-aws-lambda` |
| <img src="https://thesvg.org/icons/aws-amazon-dynamodb/default.svg" width="32" height="32" alt="Amazon DynamoDB" /> | Amazon DynamoDB | App data | `aws-amazon-dynamodb` |
| <img src="https://thesvg.org/icons/aws-amazon-simple-queue-service/default.svg" width="32" height="32" alt="Amazon SQS" /> | Amazon SQS | Queue for image processing jobs | `aws-amazon-simple-queue-service` |
| <img src="https://thesvg.org/icons/aws-amazon-cloudwatch/default.svg" width="32" height="32" alt="Amazon CloudWatch" /> | Amazon CloudWatch | Logs and metrics | `aws-amazon-cloudwatch` |

Every icon follows the same URL pattern:

```
https://thesvg.org/icons/{slug}/default.svg
```

These AWS icons also come in fixed sizes (16, 32, 64), for example `https://thesvg.org/icons/aws-aws-lambda/64.svg`.

## The request flow, laid out

Web app delivery:

<p><img src="https://thesvg.org/icons/aws-amazon-route-53/default.svg" width="40" alt="Route 53" /> → <img src="https://thesvg.org/icons/aws-amazon-cloudfront/default.svg" width="40" alt="CloudFront" /> → <img src="https://thesvg.org/icons/aws-amazon-simple-storage-service/default.svg" width="40" alt="S3" /></p>

Sign-in:

<p><img src="https://thesvg.org/icons/aws-amazon-cognito/default.svg" width="40" alt="Cognito" /></p>

API calls:

<p><img src="https://thesvg.org/icons/aws-amazon-api-gateway/default.svg" width="40" alt="API Gateway" /> → <img src="https://thesvg.org/icons/aws-aws-lambda/default.svg" width="40" alt="Lambda" /> → <img src="https://thesvg.org/icons/aws-amazon-dynamodb/default.svg" width="40" alt="DynamoDB" /></p>

Image processing (async):

<p><img src="https://thesvg.org/icons/aws-aws-lambda/default.svg" width="40" alt="Lambda" /> → <img src="https://thesvg.org/icons/aws-amazon-simple-queue-service/default.svg" width="40" alt="SQS" /> → <img src="https://thesvg.org/icons/aws-aws-lambda/default.svg" width="40" alt="Lambda" /></p>

Logs and metrics from all of the above:

<p><img src="https://thesvg.org/icons/aws-amazon-cloudwatch/default.svg" width="40" alt="CloudWatch" /></p>

From here the icons can go into draw.io, Excalidraw, Figma or a Markdown README. The same kind of prompt works for Azure and Google Cloud.

## License

AWS Architecture Icons are CC BY-ND 2.0: use them unmodified.

## Try it

```bash
npx skills add glincker/thesvg
```

Then describe your system and ask for the icons.
