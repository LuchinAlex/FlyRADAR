SHELL := /bin/bash
.DEFAULT_GOAL := check
.NOTPARALLEL:

NODE_OPTIONS ?= --max-old-space-size=2048
export NODE_OPTIONS

.PHONY: install dev lint typecheck test build check e2e format

install:
	npm ci

dev:
	npm run dev

lint:
	npm run lint

typecheck:
	npm run typecheck

test:
	npm run test

build:
	npm run build

check: lint typecheck test build

e2e:
	npm run build
	npm run test:e2e

format:
	npm run format
