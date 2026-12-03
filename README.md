# GrantRadar

A live board of cash competitions, bounties, grants and freelance gigs for builders,
tracked by Dan Lab's radar agent. Every listing is free to enter and pays cash.

GrantRadar is an open agentic website: its assistant runs in your browser, uses your
own LLM provider key (BYOK), answers only from the page's data, and can manage a
browser-local watchlist. Other agentic websites can discover and call its network
through the `.well-known/` discovery files.

Built for the Open Agentic Web Challenge. No backend, no tracking, no fees.

## Run locally

```shell
npx http-server . -p 8080
```

Open http://localhost:8080/ and expand "AI model settings" in the assistant section to
add your provider key.
