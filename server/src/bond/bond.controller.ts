import { Body, Controller, Post } from '@nestjs/common';
import { BondService } from './bond.service';
import { BondInputDto, BondOutputDto } from './bond.dto';

@Controller('bond')
export class BondController {
  constructor(private readonly bondService: BondService) {}

  @Post('calculate')
  calculateBond(@Body() input: BondInputDto): BondOutputDto {
    return this.bondService.calculateBond(input);
  }
}
