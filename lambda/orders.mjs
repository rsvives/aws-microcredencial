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

const CORS_HEADERS = {
    'Access-Control-Allow-Origin': 'https://taller-aws-uo209755.s3.eu-north-1.amazonaws.com/',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
};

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
                headers: {
                    'Content-Type': 'application/json',
                    ...CORS_HEADERS,
                },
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
                headers: {
                    'Content-Type': 'application/json',
                    ...CORS_HEADERS,
                },
                body: JSON.stringify({ message: "Order not found" })
            }
        }
        const savedOrder = data.Item

        const response = {
            statusCode: 200,
            headers: {
                'Content-Type': 'application/json',
                ...CORS_HEADERS,
            },
            body: JSON.stringify({ message: "retrieving order details", order: savedOrder }),
        };
        return response;
    }

    if (routeKey === "POST /orders") {

        const { username, price, products } = JSON.parse(event.body)

        if (!username || !price) {
            return {
                statusCode: 422,
                headers: {
                    'Content-Type': 'application/json',
                    ...CORS_HEADERS,
                },
                body: JSON.stringify({ error: "Unable to create order", message: "username or price missing" })
            }
        }
        const order = {
            Id: crypto.randomUUID(),
            username,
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
                headers: {
                    'Content-Type': 'application/json',
                    ...CORS_HEADERS,
                },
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
            headers: {
                'Content-Type': 'application/json',
                ...CORS_HEADERS,
            },
            body: JSON.stringify({ message: 'order created', order, event: eventResponse }),

        };

        return response;
    }

    return {
        statusCode: 404,
        headers: {
            'Content-Type': 'application/json',
            ...CORS_HEADERS,
        },
        body: JSON.stringify({ message: 'unknown endpoint' }),
    };

};
