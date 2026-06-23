import { Component, computed, inject } from '@angular/core';
import { JsonPipe } from '@angular/common';
import { Api } from '../../api';

@Component({
  selector: 'app-standings',
  imports: [JsonPipe],
  templateUrl: './standings.html',
  styleUrl: './standings.scss',
})
export default class Standings {
  protected readonly api = inject(Api);
}
