import frappe
import subprocess

@frappe.whitelist()
def restart_whatsapp_service():
    """
    Restarts the WhatsApp Node.js service.
    1. Kills existing process.
    2. Starts a new one (acting like a Supervisor).
    """
    import time
    import os
    
    try:
        # 1. Kill existing
        subprocess.run(['pkill', '-f', 'node index.js'], check=False)
        time.sleep(2) # Wait for cleanup
        
        # 2. Start new process (Detached)
        service_path = frappe.get_app_path("nexovate", "../whatsapp_service/index.js")
        service_dir = os.path.dirname(service_path)
        
        # Log paths for debugging
        frappe.log_error(f"Restarting Service at: {service_path}")

        # Determine Node path (fallback to 'node')
        node_bin = subprocess.run(['which', 'node'], capture_output=True, text=True).stdout.strip() or 'node'
        
        # Spawn detached process
        subprocess.Popen(
            [node_bin, 'index.js'],
            cwd=service_dir,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            start_new_session=True # Detach
        )

        return {"status": "success", "message": "Service restarted successfully"}

    except Exception as e:
        frappe.log_error(f"Error restarting WhatsApp service: {str(e)}")
        return {"status": "error", "message": str(e)}
