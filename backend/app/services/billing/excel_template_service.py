import io
from openpyxl import Workbook
from openpyxl.styles import Font, Alignment, PatternFill, Border, Side, Protection
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.utils import get_column_letter
from datetime import datetime

class ExcelTemplateService:
    @staticmethod
    def generate_candidate_template(tenant, remaining_quota):
        wb = Workbook()
        ws = wb.active
        ws.title = "Candidates"
        
        # 1. Styling Definitions
        header_font = Font(bold=True, size=12)
        center_align = Alignment(horizontal='center', vertical='center')
        yellow_fill = PatternFill(start_color='FFFF00', end_color='FFFF00', fill_type='solid')
        border = Border(
            left=Side(style='thin'), 
            right=Side(style='thin'), 
            top=Side(style='thin'), 
            bottom=Side(style='thin')
        )

        # 2. Set Headers
        headers = ["Full Name *", "Email *"]
        ws.append(headers)
        
        for col_num, cell in enumerate(ws[1], 1):
            cell.font = header_font
            cell.alignment = center_align
            cell.fill = yellow_fill
            cell.border = border
            
        # 3. Auto-size columns
        ws.column_dimensions['A'].width = 30
        ws.column_dimensions['B'].width = 40

        # 4. Freeze Header
        ws.freeze_panes = 'A2'

        # 5. Data Validation (Email)
        # Simplified email regex check for Excel
        dv_email = DataValidation(
            type="custom",
            formula1='=AND(ISERROR(FIND(" ",B2)),FIND("@",B2)>1,FIND(".",B2,FIND("@",B2))>FIND("@",B2)+1)',
            allow_blank=True
        )
        dv_email.error = 'Please enter a valid email address'
        dv_email.errorTitle = 'Invalid Email'
        ws.add_data_validation(dv_email)
        
        # 6. Apply validations to specific rows based on quota
        max_row = min(remaining_quota + 1, 1000) # Safety limit
        if max_row > 1:
            dv_email.add(f'B2:B{max_row}')
            
            # Non-empty validation for name
            dv_name = DataValidation(type="textLength", operator="greaterThan", formula1=0)
            dv_name.error = 'Full Name is required'
            dv_name.errorTitle = 'Required Field'
            ws.add_data_validation(dv_name)
            dv_name.add(f'A2:A{max_row}')

        # 7. Hidden Metadata Sheet
        meta_ws = wb.create_sheet("_meta")
        meta_data = {
            "organization_id": tenant.id,
            "organization_name": tenant.name,
            "candidate_limit": tenant.candidate_limit,
            "remaining_quota": remaining_quota,
            "generated_at": datetime.now().isoformat(),
            "template_version": "2.0.0"
        }
        for i, (key, value) in enumerate(meta_data.items(), 1):
            meta_ws.cell(row=i, column=1, value=key)
            meta_ws.cell(row=i, column=2, value=value)
        meta_ws.sheet_state = 'hidden'

        # 8. Protection
        ws.protection.password = 'TRIVEDA_secure_2026'
        ws.protection.sheet = True
        ws.protection.enable()
        
        # Unprotect only the editable range
        unlocked = Protection(locked=False)
        for row in range(2, max_row + 1):
            ws.cell(row=row, column=1).protection = unlocked
            ws.cell(row=row, column=2).protection = unlocked

        # Save to buffer
        output = io.BytesIO()
        wb.save(output)
        output.seek(0)
        return output

    @staticmethod
    def parse_candidate_template(file_content):
        from openpyxl import load_workbook
        wb = load_workbook(io.BytesIO(file_content))
        
        # 1. Validate Meta
        if "_meta" not in wb.sheetnames:
            raise ValueError("Invalid template: Missing metadata sheet")
            
        meta_ws = wb["_meta"]
        meta = {}
        for row in meta_ws.iter_rows(values_only=True):
            if row[0]: meta[row[0]] = row[1]
            
        # 2. Parse Candidates
        ws = wb["Candidates"]
        candidates = []
        for row in ws.iter_rows(min_row=2, max_col=2, values_only=True):
            name, email = row
            if not name and not email: continue # Skip empty rows
            
            if not name or not email:
                # We'll handle this in the calling function for row-level errors
                candidates.append({"name": name, "email": email, "error": "Missing required fields"})
            else:
                candidates.append({"name": name, "email": email.lower(), "error": None})
                
        return meta, candidates
