import os
from minio import Minio

def upload_to_minio(file_path):
    # Connect to MinIO API
    client = Minio(
        "localhost:9000",
        access_key="minioadmin",
        secret_key="minioadmin",
        secure=False
    )

    # TRINO VIP BUCKET (Matches your catalog name exactly)
    bucket_name = "interviewdetails123" 

    if not client.bucket_exists(bucket_name):
        client.make_bucket(bucket_name)

    base_filename = os.path.basename(file_path)
    table_name = os.path.splitext(base_filename)[0]

    # Structure: interviewdetails123/hr_data_cleaned/hr_data_cleaned.csv
    object_name = f"{table_name}/{base_filename}"

    print(f"Uploading {base_filename} to bucket {bucket_name}...")
    client.fput_object(bucket_name, object_name, file_path)

    # The folder path Trino needs
    s3_folder_path = f"s3a://{bucket_name}/{table_name}/"
    return table_name, s3_folder_path