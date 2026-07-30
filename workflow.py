import asyncio
import os
import json
import gspread
from dotenv import load_dotenv
from openai import AsyncOpenAI

import tools

# Load environment variables
load_dotenv()

async def run_workflow():
    print("[System] Booting Automated Workflow Protocol (OpenAI Engine)...")
    
    # 1. Read files and data
    try:
        with open("offer.txt", "r") as f:
            offer_content = f.read().strip()
            
        print("[System] Connecting to Google Sheets...")
        gc = gspread.service_account(filename='service_account.json')
        sh = gc.open_by_key('1Zeo1nhZeJDW8tl-PTXkQLXU9T5WkU_ZXzKGzO5r9ds0')
        worksheet = sh.sheet1
        records = worksheet.get_all_values()
        
        if not records:
            print("[Error] Target Database is empty. Aborting.")
            return
            
        # Extract headers and data
        mailing_list_content = "\n".join([",".join(row) for row in records])
            
        if not offer_content or not mailing_list_content:
            print("[Error] No active mission parameters detected. Aborting.")
            return
    except Exception as e:
        print(f"[Fatal Error] Database connection failed: {e}")
        return
        
    print("[System] Uplink established. Initializing OpenAI Core...")
    
    client = AsyncOpenAI(api_key=os.environ.get("OPENAI_API_KEY"))

    system_instructions = (
        "You are an automated newsletter design and dispatch agent.\n"
        "Your job is to:\n"
        "1. Read the offer description.\n"
        "2. Read the mailing list CSV.\n"
        "3. For EACH person in the mailing list, write a highly engaging and personalized email subject based on the offer.\n"
        "4. For EACH person, design a highly professional, ultra-sleek HTML newsletter containing the offer and their personalized copy. Use minimalist aesthetics, elegant typography (e.g. sans-serif fonts), ample whitespace, muted/monochrome luxury color palettes with subtle accent colors. Keep the layout crisp, modern, responsive, and avoid excessive clutter. Ensure it looks like a premium SaaS or luxury brand email. Use inline CSS.\n"
        "5. Use the send_html_email tool to send the HTML email to each person.\n"
        "6. Provide a final summary of successes and errors to the user."
    )

    prompt = (
        f"Mission Parameters:\n{offer_content}\n\n"
        f"Target Manifest:\n{mailing_list_content}\n\n"
        "Execute protocol now."
    )

    messages = [
        {"role": "system", "content": system_instructions},
        {"role": "user", "content": prompt}
    ]

    openai_tools = [
        {
            "type": "function",
            "function": {
                "name": "send_html_email",
                "description": "Integration for Gmail using smtplib to send rich HTML emails.",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "to_address": {"type": "string", "description": "The recipient's email address"},
                        "subject": {"type": "string", "description": "The personalized subject line"},
                        "html_body": {"type": "string", "description": "The full HTML body of the email"}
                    },
                    "required": ["to_address", "subject", "html_body"]
                }
            }
        }
    ]

    print("[System] Core Online. Streaming neural thoughts in real-time...")
    print("\n=== Protocol Summary ===")

    while True:
        try:
            stream = await client.chat.completions.create(
                model="gpt-4o",
                messages=messages,
                tools=openai_tools,
                stream=True
            )
            
            tool_calls = {}
            full_response_text = ""
            
            async for chunk in stream:
                delta = chunk.choices[0].delta
                
                # Print text content
                if delta.content:
                    safe_text = delta.content.encode('ascii', 'replace').decode('ascii')
                    print(f"[Thinking] {safe_text}", end="", flush=True)
                    full_response_text += delta.content

                # Accumulate tool calls
                if delta.tool_calls:
                    for tc in delta.tool_calls:
                        if tc.index not in tool_calls:
                            tool_calls[tc.index] = {
                                "id": tc.id,
                                "type": "function",
                                "function": {"name": tc.function.name, "arguments": ""}
                            }
                        if tc.function.arguments:
                            tool_calls[tc.index]["function"]["arguments"] += tc.function.arguments

            # Add model response to messages history
            assistant_message = {"role": "assistant", "content": full_response_text}
            if tool_calls:
                assistant_message["tool_calls"] = list(tool_calls.values())
            messages.append(assistant_message)

            # If no tool calls were requested, we are done
            if not tool_calls:
                break
                
            # Execute tool calls
            for idx, tc in tool_calls.items():
                func_name = tc["function"]["name"]
                try:
                    args = json.loads(tc["function"]["arguments"])
                except json.JSONDecodeError:
                    print(f"\n[Tool Execution] Error: Invalid JSON arguments for {func_name}")
                    args = {}
                    
                if func_name == "send_html_email":
                    print(f"\n[Tool Execution] send_html_email to {args.get('to_address')}...", flush=True)
                    # Add a 2 second throttle between emails on top of the OpenAI streaming time
                    import time
                    time.sleep(2)
                    
                    try:
                        result = tools.send_html_email(
                            to_address=args.get("to_address"),
                            subject=args.get("subject"),
                            html_body=args.get("html_body")
                        )
                    except Exception as e:
                        result = f"Error: {str(e)}"
                else:
                    result = f"Error: Unknown function {func_name}"
                    
                # Append tool result to messages
                messages.append({
                    "role": "tool",
                    "tool_call_id": tc["id"],
                    "content": str(result)
                })

        except Exception as e:
            print(f"\n[Fatal Error] OpenAI API Failure: {e}")
            break

    print("\n========================\n")
    print("[System] Protocol Finished. Disconnecting core.\n")

if __name__ == "__main__":
    asyncio.run(run_workflow())
