import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
    DynamoDBDocumentClient,
    UpdateCommand
} from "@aws-sdk/lib-dynamodb";

const dynamoClient = new DynamoDBClient({});
const dynamo = DynamoDBDocumentClient.from(dynamoClient);
const tableName = "UO209755-orders";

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
        body: JSON.stringify({ message: "order processed", order: processedOrder }),
    };
    return response;
};
