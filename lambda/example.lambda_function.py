import json
import boto3 
import uuid

dynamodb = boto3.resource('dynamodb')
colores = dynamodb.Table('Colores-UO209755')


def lambda_handler(event, context):
    new_item={
        'Id': str(uuid.uuid4()),
        'Color': 'verde'
    }

    colores.put_item(Item=new_item)
    
    # TODO implement
    return {
        'statusCode': 200,
        'body': json.dumps({
            "message": "color guardado correctamente",
            "colorId": new_item['Id']
        })
    }
