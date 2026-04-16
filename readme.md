# AWS Orders

## Frontend

[Frontend Repository](https://github.com/rsvives/awsmicrocredencial-frontend)


## Backend Schema

<img src="./img/aws-schema.png" alt="AWS schema" width="800">


### AWS resources:

#### S3 Bucket
Not yet configured

#### API Gateway (api-gateway-UO209755):

routes:
- POST `/orders`
body:
```json
{
  "address":"calle uria 54",
  "price": 1.12
}

```
- GET `/orders/{id}`

#### Lambdas:
- [UO209755-orders](./lambda/orders.mjs): triggered from POST `/orders` and GET `/orders/{id}` 
- [UO209755-process_order](./lambda/process_order.mjs): triggered from SQS


#### EventBridge
- UO209755-event-order_created:
```json
{
  "source": ["UO209755-orders"],
  "detail-type": ["OrderCreated"]
}
```

#### SQS
- UO209755


#### Policies/roles:
- UO209755-eventbridge_policy-put-2
- UO209755-lambda-queue-process_order
- UO209755-process_order-role-clhv1n3g
