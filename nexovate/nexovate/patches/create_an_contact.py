import frappe


def execute():
    # Prevent duplicate creation
    if frappe.db.exists("DocType", "Nexovate Contact"):
        return

    doc = frappe.get_doc({
        "doctype": "DocType",
        "name": "Nexovate Contact",
        "module": "Nexovate",
        "custom": 1,
        "issingle": 0,
        "autoname": "format:CONT-{YYYY}-{#####}",
        "engine": "InnoDB",
        "index_web_pages_for_search": 1,
        "track_changes": 1,
        "sort_field": "modified",
        "sort_order": "DESC",

        "fields": [
            {
                "fieldname": "full_name",
                "label": "Full Name",
                "fieldtype": "Data",
                "reqd": 1,
                "in_list_view": 1
            },
            {
                "fieldname": "email",
                "label": "Email",
                "fieldtype": "Data",
                "reqd": 1,
                "in_list_view": 1,
                "options": "Email"
            },
            {
                "fieldname": "message",
                "label": "Message",
                "fieldtype": "Small Text",
                "reqd": 1
            }
        ],

        "permissions": [
            {
                "role": "System Manager",
                "read": 1,
                "write": 1,
                "create": 1,
                "delete": 1,
                "email": 1,
                "export": 1,
                "print": 1,
                "report": 1,
                "share": 1
            }
        ]
    })

    doc.insert(ignore_permissions=True)
    frappe.db.commit()
