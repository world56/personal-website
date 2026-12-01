#!/bin/sh

if [ -d "./build" ]; then
  rm -rf ./build
fi

cp -r public .next/standalone/ 
cp -r .next/static .next/standalone/.next/ 

mv .next/standalone ./build
rm -f ./build/.env ./build/.env.production
rm -rf ./.next
