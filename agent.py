import asyncio
from google.antigravity import Agent, LocalAgentConfig, CapabilitiesConfig
from google.antigravity.utils.interactive import run_interactive_loop

async def main():
    # Configure the agent. We can enable tools by passing capabilities.
    config = LocalAgentConfig(
        system_instructions="You are a helpful AI agent built with the Google Antigravity SDK.",
        capabilities=CapabilitiesConfig(),
    )

    # Spawn the agent and run the interactive loop
    async with Agent(config) as agent:
        print("Agent is ready! Type 'exit' to quit.")
        await run_interactive_loop(agent)

if __name__ == "__main__":
    asyncio.run(main())
