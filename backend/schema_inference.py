import pandas as pd
import re

def clean_column_name(col_name):
    """
    Cleans up column names so Trino accepts them.
    (e.g. 'Employee Name ' -> 'employee_name')
    """
    clean_name = str(col_name).strip().lower()
    # Replace spaces and weird characters with underscores
    clean_name = re.sub(r'[^a-z0-9_]', '_', clean_name)
    
    # If the column accidentally starts with a number, fix it
    if clean_name and clean_name[0].isdigit():
        clean_name = "col_" + clean_name
        
    return clean_name

def generate_trino_schema(file_path):
    """
    Reads the CSV, maps every column to VARCHAR to satisfy Hive constraints,
    and returns a mapping dictionary of the original names to cleaned names.
    """
    df = pd.read_csv(file_path, nrows=1) # We only need 1 row to get column names now!
    
    schema_parts = []
    mapping = {}  # NEW: Initialize the mapping dictionary
    
    for col in df.columns:
        clean_col = clean_column_name(col)
        
        # Store the Original -> Cleaned relationship
        mapping[col] = clean_col
        
        # Trino Hive CSV format REQUIRES everything to be a VARCHAR
        sql_type = 'VARCHAR' 
            
        schema_parts.append(f"{clean_col} {sql_type}")
        
    final_sql_schema = ",\n    ".join(schema_parts)
    
    # CRITICAL: We now return TWO variables
    return final_sql_schema, mapping

if __name__ == "__main__":
    print("Testing Schema Guesser...")
    try:
        # Unpack the two returned variables
        schema_string, schema_mapping = generate_trino_schema("hr_data_cleaned.csv")
        
        print("--- Generated SQL Schema ---")
        print(schema_string)
        print("\n--- Column Mapping Dictionary ---")
        print(schema_mapping)
    except Exception as e:
        print(f"Error: {e}")