import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
    DynamoDBDocumentClient,
    UpdateCommand
} from "@aws-sdk/lib-dynamodb";

const dynamoClient = new DynamoDBClient({});
const dynamo = DynamoDBDocumentClient.from(dynamoClient);
const tableName = "UO209755-orders";

const CORS_HEADERS = {
    'Access-Control-Allow-Origin': 'https://taller-aws-uo209755.s3.eu-north-1.amazonaws.com',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
};

export const handler = async (event, context) => {
    console.log(event, event.Records)

    const order = JSON.parse(event.Records[0].body)

    console.log('order', order, order.Id)


    const processedOrder = await dynamo.send(
        new UpdateCommand({
            TableName: tableName,
            Key: {
                Id: order.Id
            },
            UpdateExpression: "set orderStatus = :orderStatus",
            ExpressionAttributeValues: {
                ":orderStatus": "processed",
            },
            ReturnValues: "ALL_NEW",
        })
    );

    if (!processedOrder) {
        return {
            statusCode: 500,
            body: JSON.stringify({ message: "Error processing order" })
        }
    }

    const response = {
        statusCode: 200,
        headers: {
            'Content-Type': 'application/json',
            ...CORS_HEADERS,
        },
        body: JSON.stringify({ message: "order processed", order: processedOrder }),
    };
    return response;
};
