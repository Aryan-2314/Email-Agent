import asyncio
from workflow import NewsletterWorkflowHandler

async def main():
    handler = NewsletterWorkflowHandler()
    await handler.run_workflow()

if __name__ == "__main__":
    asyncio.run(main())
