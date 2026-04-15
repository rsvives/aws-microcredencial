import { EventBridgeClient, PutEventsCommand } from "@aws-sdk/client-eventbridge";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
    DynamoDBDocumentClient,
    ScanCommand,
    PutCommand,
    GetCommand,
    DeleteCommand,
} from "@aws-sdk/lib-dynamodb";
import crypto from 'node:crypto';

const eventbridge = new EventBridgeClient({});

const dynamoClient = new DynamoDBClient({});
const dynamo = DynamoDBDocumentClient.from(dynamoClient);
const tableName = "UO209755-orders";

export const handler = async (event, context) => {

    const { routeKey } = event

    if (routeKey === "GET /orders/{id}") {
        const orderId = event.pathParameters.id
        console.log('getting order details', orderId)

        if (!orderId) {
            return {
                statusCode: 422,
                body: JSON.stringify({ message: "orderId missing" })
            }
        }

        const data = await dynamo.send(
            new GetCommand({
                TableName: tableName,
                Key: {
                    Id: orderId,
                },
            })
        );
        if (!data) {
            return {
                statusCode: 404,
                body: JSON.stringify({ message: "Order not found" })
            }
        }
        const savedOrder = data.Item

        const response = {
            statusCode: 200,
            body: JSON.stringify({ message: "retrieving order details", order: savedOrder }),
        };
        return response;
    }

    if (routeKey === "POST /orders") {

        const { address, price, products } = JSON.parse(event.body)

        if (!address || !price) {
            return {
                statusCode: 422,
                body: JSON.stringify({ error: "Unable to create order", message: "Address or price missing" })
            }
        }
        const order = {
            Id: crypto.randomUUID(),
            address,
            price,
            orderStatus: 'created'
        }

        const savedOrder = await dynamo.send(
            new PutCommand({
                TableName: tableName,
                Item: order
            })
        );

        if (!savedOrder) {
            return {
                statusCode: 500,
                body: JSON.stringify({ message: "Error saving order" })
            }
        }

        const command = new PutEventsCommand({
            Entries: [
                {
                    Source: "UO209755-orders",
                    DetailType: "OrderCreated",
                    Detail: JSON.stringify(order),
                    EventBusName: "default",
                },
            ],
        });

        const eventResponse = await eventbridge.send(command);

        // revisa FailedEntryCount
        if (eventResponse.FailedEntryCount > 0) {
            console.error("Fallos al publicar eventos:", eventResponse.Entries);
        }

        const response = {
            statusCode: 200,
            body: JSON.stringify({ message: 'order created', order, event: eventResponse }),

        };

        return response;
    }

    return {
        statusCode: 404,
        body: JSON.stringify({ message: 'unknown endpoint' }),
    };

};
